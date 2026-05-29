package com.playmotech.ghost_coach.common.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import lombok.*;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "users")
public class User extends BaseEntity {

    @Column(name = "full_name", nullable = false)
    private String fullName;

    @Column(name = "email", nullable = false, unique = true)
    private String email;

    @Column(name = "password", nullable = false)
    private String password;

    @Column(name = "sport", nullable = false)
    private String sport;

    @Column(name = "position", nullable = false)
    private String position;

    @Column(name = "age", nullable = false)
    private Integer age;

    @Column(name = "experience_level", nullable = false)
    private String experienceLevel;
}
