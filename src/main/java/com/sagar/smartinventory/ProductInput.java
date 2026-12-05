package com.sagar.smartinventory;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;

public record ProductInput(
    @NotBlank @Pattern(regexp = "[a-zA-Z0-9][a-zA-Z0-9_-]{0,31}") String sku,
    @NotBlank @Size(max = 100) String name,
    @NotBlank @Size(max = 60) String category,
    @NotNull @Min(0) @Max(1000000) Integer quantity,
    @NotNull @Min(0) @Max(1000000) Integer reorderLevel,
    @NotNull @DecimalMin("0") @Digits(integer = 10, fraction = 2) BigDecimal unitPrice,
    Long version
) {}
