package com.tripmate.repository;

import com.tripmate.entity.Sightseeing;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface SightseeingRepository extends JpaRepository<Sightseeing, Long> {
    List<Sightseeing> findByLocationId(Long locationId);
}
