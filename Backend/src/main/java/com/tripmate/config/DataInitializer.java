package com.tripmate.config;

import com.tripmate.entity.Role;
import com.tripmate.entity.Role.RoleType;
import com.tripmate.repository.RoleRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class DataInitializer {

    @Bean
    CommandLineRunner initDatabase(RoleRepository roleRepository, com.tripmate.repository.UserRepository userRepository,
            org.springframework.security.crypto.password.PasswordEncoder passwordEncoder) {
        return args -> {
            if (roleRepository.count() == 0) {
                roleRepository.save(new Role(null, RoleType.ROLE_USER));
                roleRepository.save(new Role(null, RoleType.ROLE_ADMIN));

            }

            if (!userRepository.existsByEmail("admin@tripmate.com")) {
                com.tripmate.entity.User admin = new com.tripmate.entity.User();
                admin.setName("Admin");
                admin.setEmail("admin@tripmate.com");
                admin.setPassword(passwordEncoder.encode("admin123")); // Default Password
                admin.setPhone("0000000000");

                java.util.Set<Role> roles = new java.util.HashSet<>();
                roleRepository.findByName(RoleType.ROLE_ADMIN).ifPresent(roles::add);
                roleRepository.findByName(RoleType.ROLE_USER).ifPresent(roles::add);
                admin.setRoles(roles);

                userRepository.save(admin);

            }
        };
    }
}
