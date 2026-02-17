package com.tripmate.repository;

import com.tripmate.entity.UserViolation;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.Optional;

@Repository
public interface UserViolationRepository extends JpaRepository<UserViolation, Long> {
    Optional<UserViolation> findByUserIdAndViolationType(Long userId, UserViolation.ViolationType violationType);
}
