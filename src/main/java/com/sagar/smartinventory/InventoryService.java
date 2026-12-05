package com.sagar.smartinventory;

import java.util.List;
import java.util.Locale;
import java.util.Objects;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
@Transactional
public class InventoryService {
    private final ProductRepository products;
    public InventoryService(ProductRepository products) { this.products = products; }

    @Transactional(readOnly = true)
    public List<Product> list() { return products.findAll(Sort.by("id")); }

    public Product save(Long id, ProductInput input) {
        Product p = id == null ? new Product() : current(id, input.version());
        p.sku = input.sku().toUpperCase(Locale.ROOT);
        p.name = input.name().strip();
        p.category = input.category().strip();
        p.quantity = input.quantity();
        p.reorderLevel = input.reorderLevel();
        p.unitPrice = input.unitPrice();
        return products.saveAndFlush(p);
    }

    public Product adjust(long id, int delta, Long version) {
        Product p = current(id, version);
        long next = (long) p.quantity + delta;
        if (delta == 0 || next < 0 || next > 1000000)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Resulting stock must be between 0 and 1,000,000. Enter a nonzero adjustment.");
        p.quantity = (int) next;
        return products.saveAndFlush(p);
    }

    public void delete(long id, long version) { products.delete(current(id, version)); }

    private Product current(long id, Long version) {
        Product p = products.findById(id).orElseThrow(() ->
            new ResponseStatusException(HttpStatus.NOT_FOUND, "Product no longer exists."));
        if (!Objects.equals(p.version, version))
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Product changed. Close this form and refresh before trying again.");
        return p;
    }
}
