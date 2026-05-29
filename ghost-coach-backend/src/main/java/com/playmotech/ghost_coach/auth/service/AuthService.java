package com.playmotech.ghost_coach.auth.service;

import com.playmotech.ghost_coach.auth.dto.JwtResponse;
import com.playmotech.ghost_coach.auth.dto.LoginRequest;
import com.playmotech.ghost_coach.auth.dto.RegisterRequest;
import com.playmotech.ghost_coach.auth.dto.UserResponse;
import com.playmotech.ghost_coach.auth.dto.TokenRefreshRequest;
import com.playmotech.ghost_coach.auth.dto.TokenRefreshResponse;
import com.playmotech.ghost_coach.common.entity.User;
import com.playmotech.ghost_coach.common.entity.RefreshToken;
import com.playmotech.ghost_coach.common.repository.UserRepository;
import com.playmotech.ghost_coach.common.exception.BadRequestException;
import com.playmotech.ghost_coach.common.exception.UnauthorizedException;
import com.playmotech.ghost_coach.common.exception.TokenRefreshException;
import com.playmotech.ghost_coach.auth.config.JwtTokenProvider;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider tokenProvider;
    private final AuthenticationManager authenticationManager;
    private final RefreshTokenService refreshTokenService;

    @Transactional
    public JwtResponse register(RegisterRequest request) {
        if (userRepository.existsByEmail(request.getEmail())) {
            throw new BadRequestException("An account is already registered with this email: " + request.getEmail());
        }

        // Create User Entity
        User user = User.builder()
                .fullName(request.getFullName())
                .email(request.getEmail().toLowerCase().trim())
                .password(passwordEncoder.encode(request.getPassword()))
                .sport(request.getSport())
                .position(request.getPosition())
                .age(request.getAge())
                .experienceLevel(request.getExperienceLevel())
                .build();

        User savedUser = userRepository.save(user);

        // Auto-generate JWT token for registration response
        String token = tokenProvider.generateToken(savedUser.getEmail());
        RefreshToken refreshToken = refreshTokenService.createRefreshToken(savedUser.getId());

        return JwtResponse.builder()
                .token(token)
                .refreshToken(refreshToken.getToken())
                .user(mapToUserResponse(savedUser))
                .build();
    }

    public JwtResponse login(LoginRequest request) {
        try {
            Authentication authentication = authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(
                            request.getEmail().toLowerCase().trim(),
                            request.getPassword()
                    )
            );

            SecurityContextHolder.getContext().setAuthentication(authentication);
            String token = tokenProvider.generateToken(authentication);

            User user = userRepository.findByEmail(request.getEmail().toLowerCase().trim())
                    .orElseThrow(() -> new BadRequestException("User profile not found."));

            RefreshToken refreshToken = refreshTokenService.createRefreshToken(user.getId());

            return JwtResponse.builder()
                    .token(token)
                    .refreshToken(refreshToken.getToken())
                    .user(mapToUserResponse(user))
                    .build();
        } catch (Exception ex) {
            throw new UnauthorizedException("Invalid email or password credentials.");
        }
    }

    public TokenRefreshResponse refreshToken(TokenRefreshRequest request) {
        String requestRefreshToken = request.getRefreshToken();

        return refreshTokenService.findByToken(requestRefreshToken)
                .map(refreshTokenService::verifyExpiration)
                .map(RefreshToken::getUser)
                .map(user -> {
                    String token = tokenProvider.generateToken(user.getEmail());
                    return TokenRefreshResponse.builder()
                            .accessToken(token)
                            .refreshToken(requestRefreshToken)
                            .build();
                })
                .orElseThrow(() -> new TokenRefreshException(requestRefreshToken,
                        "Refresh token is not in database!"));
    }

    private UserResponse mapToUserResponse(User user) {
        return UserResponse.builder()
                .id(user.getId())
                .fullName(user.getFullName())
                .email(user.getEmail())
                .sport(user.getSport())
                .position(user.getPosition())
                .age(user.getAge())
                .experienceLevel(user.getExperienceLevel())
                .build();
    }
}
