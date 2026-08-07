package com.cyberlens.score;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.UUID;

@Repository
public interface ScoreBreakdownRepository extends JpaRepository<ScoreBreakdown, UUID> {
}
