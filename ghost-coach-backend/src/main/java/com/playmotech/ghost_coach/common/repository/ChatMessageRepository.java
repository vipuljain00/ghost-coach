package com.playmotech.ghost_coach.common.repository;

import com.playmotech.ghost_coach.common.entity.Chat;
import com.playmotech.ghost_coach.common.entity.ChatMessage;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface ChatMessageRepository extends JpaRepository<ChatMessage, Long> {
    
    List<ChatMessage> findByChatOrderByCreatedAtAsc(Chat chat);
    
    List<ChatMessage> findByChatOrderByCreatedAtDesc(Chat chat, Pageable pageable);
}
