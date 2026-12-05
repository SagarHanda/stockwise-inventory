package com.sagar.smartinventory;

import java.math.BigDecimal;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.web.server.ResponseStatusException;
import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@ActiveProfiles("demo")
class SmartinventoryApplicationTests {
    @Autowired InventoryService service;

    @Test
    void rejectsStaleUpdatesAndPreventsNegativeInventory() {
        Product item = service.save(null, new ProductInput("test-01", "Test pen", "Office", 4, 2,
            new BigDecimal("19.99"), null));
        assertEquals("TEST-01", item.sku);
        Product updated = service.adjust(item.id, -3, item.version);
        assertEquals(1, updated.quantity);
        assertEquals(409, assertThrows(ResponseStatusException.class,
            () -> service.adjust(item.id, 2, item.version)).getStatusCode().value());
        assertEquals(400, assertThrows(ResponseStatusException.class,
            () -> service.adjust(item.id, -2, updated.version)).getStatusCode().value());
        service.delete(item.id, updated.version);
    }
}
