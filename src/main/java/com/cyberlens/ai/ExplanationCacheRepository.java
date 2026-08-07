package com.cyberlens.ai;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface ExplanationCacheRepository extends JpaRepository<ExplanationCache, String> {
}
