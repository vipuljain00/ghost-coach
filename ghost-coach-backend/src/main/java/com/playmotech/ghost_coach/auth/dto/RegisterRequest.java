package com.playmotech.ghost_coach.auth.dto;

import jakarta.validation.constraints.*;
import lombok.*;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class RegisterRequest {

    @NotBlank(message = "Full name is required")
    @Size(min = 2, max = 100, message = "Name must be between 2 and 100 characters")
    private String fullName;

    @NotBlank(message = "Email is required")
    @Email(message = "Please provide a valid email address")
    private String email;

    @NotBlank(message = "Password is required")
    @Size(min = 6, max = 50, message = "Password must be between 6 and 50 characters")
    private String password;

    @NotBlank(message = "Sport is required")
    private String sport;

    @NotBlank(message = "Position or role is required")
    private String position;

    @NotNull(message = "Age is required")
    @Min(value = 5, message = "Age must be at least 5 years")
    @Max(value = 99, message = "Age must be below 100 years")
    private Integer age;

    @NotBlank(message = "Experience level is required")
    private String experienceLevel;
}
