package com.playmotech.ghost_coach.common.repository;

import com.playmotech.ghost_coach.common.entity.Chat;
import com.playmotech.ghost_coach.common.entity.CoachingSession;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface ChatRepository extends JpaRepository<Chat, Long> {
    
    List<Chat> findByCoachingSession(CoachingSession coachingSession);
}
