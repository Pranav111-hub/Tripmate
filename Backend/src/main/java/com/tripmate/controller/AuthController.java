package com.tripmate.controller;

import com.tripmate.dto.LoginDTO;
import com.tripmate.dto.RegisterDTO;
import com.tripmate.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Collections;

@RestController
@RequestMapping("/api/auth")
@CrossOrigin(origins = "http://localhost:3000") // Allow Frontend
public class AuthController {

    @Autowired
    private AuthService authService;

    @PostMapping("/register")
    public ResponseEntity<?> register(@Valid @RequestBody RegisterDTO registerDTO,
            org.springframework.validation.BindingResult bindingResult) {
        if (bindingResult.hasErrors()) {
            java.util.Map<String, String> errors = new java.util.HashMap<>();
            for (org.springframework.validation.FieldError error : bindingResult.getFieldErrors()) {
                errors.put(error.getField(), error.getDefaultMessage());
            }
            return ResponseEntity.badRequest().body(errors);
        }
        authService.register(registerDTO);
        return ResponseEntity.ok(Collections.singletonMap("message", "User registered successfully"));
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@Valid @RequestBody LoginDTO loginDTO) {
        try {
            String token = authService.login(loginDTO);
            return ResponseEntity.ok(Collections.singletonMap("token", token));
        } catch (org.springframework.security.authentication.BadCredentialsException e) {
            return ResponseEntity.status(401).body("Invalid credentials");
        } catch (RuntimeException e) {
            if (e.getMessage() != null && e.getMessage().contains("blocked")) {
                return ResponseEntity.status(403).body("Blocked Account");
            }
            return ResponseEntity.status(401).body("Invalid credentials");
        }
    }
}
