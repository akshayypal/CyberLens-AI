package com.cyberlens.scan.ssl;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface SslCacheRepository extends JpaRepository<SslCache, String> {
}
