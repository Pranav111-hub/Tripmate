package com.tripmate.controller;

import com.tripmate.entity.ContactQuery;
import com.tripmate.repository.ContactQueryRepository;
import com.tripmate.service.EmailService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/contact")
public class ContactController {

    @Autowired
    private ContactQueryRepository contactQueryRepository;

    @Value("${app.email.from}")
    private String adminEmail;

    @Autowired
    private EmailService emailService;

    @PostMapping
    public ResponseEntity<?> submitQuery(@RequestBody ContactQuery query) {
        try {
            contactQueryRepository.save(query);
            // Send email to support (using admin email)
            emailService.sendEmail(adminEmail, "New Contact Query: " + query.getSubject(),
                    "From User: " + query.getName() + " (" + query.getEmail() + ")\n\n" + query.getMessage());
            return ResponseEntity.ok("Query submitted successfully");
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.badRequest().body(new com.tripmate.dto.MessageResponse("Error: " + e.getMessage()));
        }
    }
}
