package com.tripmate.controller;

import com.razorpay.Order;
import com.razorpay.RazorpayException;
import com.tripmate.dto.CreateOrderRequest;
import com.tripmate.dto.OrderResponse;
import com.tripmate.dto.PaymentVerifyRequest;
import com.tripmate.entity.*;
import com.tripmate.repository.*;
import com.tripmate.service.RazorpayService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/payments")
public class PaymentController {

    @Autowired
    private PaymentRepository paymentRepository;

    @Autowired
    private com.tripmate.security.JwtUtil jwtUtil;

    @Autowired
    private RazorpayService razorpayService;

    @Autowired
    private InvoiceSplitRepository invoiceSplitRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private TripRepository tripRepository;

    @Value("${razorpay.key.id}")
    private String razorpayKeyId;

    // ========== EXISTING ENDPOINT (unchanged) ==========

    @GetMapping("/my")
    public ResponseEntity<?> getMyPayments(HttpServletRequest request) {
        String authHeader = request.getHeader("Authorization");
        String token = null;
        if (authHeader != null && authHeader.startsWith("Bearer ")) {
            token = authHeader.substring(7);
        }

        if (token == null) {
            return ResponseEntity.status(401).body("Unauthorized");
        }

        // Extract User ID from Token Claim "id"
        Number userIdNum = jwtUtil.extractClaim(token, claims -> claims.get("id", Number.class));
        Long userId = userIdNum.longValue();

        List<Payment> payments = paymentRepository.findByUserId(userId);
        return ResponseEntity.ok(payments);
    }

    // ========== NEW RAZORPAY ENDPOINTS ==========

    /**
     * Create Razorpay Order
     * POST /api/payments/create-order
     */
    @PostMapping("/create-order")
    public ResponseEntity<?> createOrder(@RequestBody CreateOrderRequest request) {
        try {
            // Convert amount to paise (₹1 = 100 paise)
            int amountInPaise = (int) (request.getAmount() * 100);

            Order order = razorpayService.createOrder(amountInPaise);

            OrderResponse response = new OrderResponse(
                    order.get("id"),
                    order.get("amount"),
                    order.get("currency"),
                    razorpayKeyId);

            return ResponseEntity.ok(response);
        } catch (RazorpayException e) {
            return ResponseEntity.status(500).body(Map.of(
                    "message", "Error creating Razorpay order: " + e.getMessage()));
        }
    }

    /**
     * Verify Razorpay Payment Signature & Save Payment
     * POST /api/payments/verify
     */
    @PostMapping("/verify")
    public ResponseEntity<?> verifyPayment(@RequestBody PaymentVerifyRequest request,
            HttpServletRequest httpRequest) {
        // 1. Verify signature
        boolean isValid = razorpayService.verifySignature(
                request.getRazorpayOrderId(),
                request.getRazorpayPaymentId(),
                request.getRazorpaySignature());

        if (!isValid) {
            return ResponseEntity.status(400).body(Map.of("message", "Invalid payment signature"));
        }

        // 2. Get the authenticated user
        String authHeader = httpRequest.getHeader("Authorization");
        String token = authHeader.substring(7);
        Number userIdNum = jwtUtil.extractClaim(token, claims -> claims.get("id", Number.class));
        Long userId = userIdNum.longValue();

        // 3. Get the invoice split
        InvoiceSplit split = invoiceSplitRepository.findById(request.getSplitId())
                .orElse(null);

        if (split == null) {
            return ResponseEntity.status(404).body(Map.of("message", "Invoice split not found"));
        }

        // 4. Get trip from the invoice split
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));
        Trip trip = split.getInvoice().getTrip();

        // 5. Calculate actual amount to pay (remaining due)
        Double totalShare = split.getAmount();
        Double alreadyPaid = paymentRepository.sumAmountByTripIdAndUserId(trip.getId(), userId);
        Double amountToPay = totalShare - alreadyPaid;

        // 6. Save Payment record
        Payment payment = new Payment();
        payment.setUser(user);
        payment.setTrip(trip);
        payment.setAmount(amountToPay > 0 ? amountToPay : totalShare);
        payment.setPaymentDate(LocalDateTime.now());
        payment.setStatus("SUCCESS");
        payment.setRazorpayOrderId(request.getRazorpayOrderId());
        payment.setRazorpayPaymentId(request.getRazorpayPaymentId());
        payment.setRazorpaySignature(request.getRazorpaySignature());

        paymentRepository.save(payment);

        // 7. Update InvoiceSplit status to PAID
        split.setStatus(InvoiceSplit.SplitStatus.PAID);
        invoiceSplitRepository.save(split);

        return ResponseEntity.ok(Map.of(
                "message", "Payment verified and recorded successfully",
                "paymentId", payment.getId()));
    }
}
