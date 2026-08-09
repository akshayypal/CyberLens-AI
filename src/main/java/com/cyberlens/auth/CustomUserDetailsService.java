package com.cyberlens.auth;

import com.cyberlens.user.User;
import com.cyberlens.user.UserRepository;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

import java.util.Collections;

@Service
public class CustomUserDetailsService implements UserDetailsService {

    private final UserRepository userRepository;

    public CustomUserDetailsService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @SuppressWarnings("null")
    @Override
    public UserDetails loadUserByUsername(String identifier) throws UsernameNotFoundException {
        User user;
        if (identifier.contains("@")) {
            user = userRepository.findByEmail(identifier)
                    .orElseThrow(() -> new UsernameNotFoundException("User not found with email: " + identifier));
        } else {
            try {
                java.util.UUID id = java.util.UUID.fromString(identifier);
                user = userRepository.findById(id)
                        .orElseThrow(() -> new UsernameNotFoundException("User not found with id: " + identifier));
            } catch (IllegalArgumentException e) {
                throw new UsernameNotFoundException("Invalid user identifier: " + identifier);
            }
        }

        return org.springframework.security.core.userdetails.User
                .withUsername(user.getId().toString()) // We use user UUID as the principal username
                .password(user.getPasswordHash())
                .authorities(Collections.emptyList())
                .build();
    }
}
