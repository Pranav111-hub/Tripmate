package com.tripmate.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "sightseeing_services")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class Sightseeing {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String name;

    @Column(nullable = false)
    private Double price;

    private String imageUrl;

    @ManyToOne
    @JoinColumn(name = "location_id", nullable = false)
    private Location location;
}
