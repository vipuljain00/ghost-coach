package com.playmotech.ghost_coach.common.repository;

import com.playmotech.ghost_coach.common.entity.CoachingSession;
import com.playmotech.ghost_coach.common.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

@Repository
public interface CoachingSessionRepository extends JpaRepository<CoachingSession, Long> {

    Page<CoachingSession> findByUserOrderByCreatedAtDesc(User user, Pageable pageable);
}
