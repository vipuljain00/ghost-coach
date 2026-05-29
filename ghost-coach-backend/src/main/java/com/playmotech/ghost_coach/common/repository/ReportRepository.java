package com.playmotech.ghost_coach.common.repository;

import com.playmotech.ghost_coach.common.entity.Report;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface ReportRepository extends JpaRepository<Report, Long> {
}
