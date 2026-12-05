package com.sagar.smartinventory;

import jakarta.persistence.*;
import java.math.BigDecimal;

@Entity
@Table(name = "stockwise_products")
public class Product {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;
    @Version
    public Long version;
    @Column(nullable = false, unique = true, length = 32)
    public String sku;
    @Column(nullable = false, length = 100)
    public String name;
    @Column(nullable = false, length = 60)
    public String category;
    public int quantity;
    public int reorderLevel;
    @Column(nullable = false, precision = 12, scale = 2)
    public BigDecimal unitPrice;
}
