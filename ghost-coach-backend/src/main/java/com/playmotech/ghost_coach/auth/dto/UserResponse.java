package com.playmotech.ghost_coach.auth.dto;

import lombok.*;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UserResponse {

    private Long id;
    private String fullName;
    private String email;
    private String sport;
    private String position;
    private Integer age;
    private String experienceLevel;
}
