package com.sagar.smartinventory;

import java.util.List;
import java.util.Map;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.OptimisticLockingFailureException;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/products")
public class InventoryController {
    public record Adjustment(@NotNull Integer delta, @NotNull Long version) {}
    private final InventoryService service;
    public InventoryController(InventoryService service) { this.service = service; }
    @GetMapping public List<Product> list() { return service.list(); }
    @PostMapping @ResponseStatus(HttpStatus.CREATED)
    public Product create(@Valid @RequestBody ProductInput input) { return service.save(null, input); }
    @PutMapping("/{id}")
    public Product update(@PathVariable long id, @Valid @RequestBody ProductInput input) { return service.save(id, input); }
    @PostMapping("/{id}/adjustments")
    public Product adjust(@PathVariable long id, @Valid @RequestBody Adjustment input) {
        return service.adjust(id, input.delta(), input.version());
    }
    @DeleteMapping("/{id}") @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable long id, @RequestParam long version) { service.delete(id, version); }

    @ExceptionHandler(DataIntegrityViolationException.class) @ResponseStatus(HttpStatus.CONFLICT)
    Map<String,String> duplicate() { return Map.of("message", "This SKU is already in use."); }
    @ExceptionHandler(OptimisticLockingFailureException.class) @ResponseStatus(HttpStatus.CONFLICT)
    Map<String,String> conflict() { return Map.of("message", "Another update was saved. Close and refresh."); }
    @ExceptionHandler(MethodArgumentNotValidException.class) @ResponseStatus(HttpStatus.BAD_REQUEST)
    Map<String,String> invalid(MethodArgumentNotValidException ex) {
        var error = ex.getBindingResult().getFieldErrors().getFirst();
        return Map.of("message", error.getField() + " " + error.getDefaultMessage());
    }
    @ExceptionHandler(ResponseStatusException.class)
    org.springframework.http.ResponseEntity<Map<String,String>> rejected(ResponseStatusException ex) {
        return org.springframework.http.ResponseEntity.status(ex.getStatusCode()).body(Map.of("message", ex.getReason()));
    }
}
