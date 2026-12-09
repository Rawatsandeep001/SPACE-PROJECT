
package com.spacescience.backend;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/contact")
@CrossOrigin(origins = "*")
public class ContactMessageController {

    private final ContactMessageRepository repository;

    public ContactMessageController(ContactMessageRepository repository) {
        this.repository = repository;
    }

    // Submit a contact message
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ContactMessage submitMessage(@RequestBody ContactMessage contactMessage) {
        return repository.save(contactMessage);
    }

    // Get all contact messages
    @GetMapping
    public List<ContactMessage> getAllMessages() {
        return repository.findAll();
    }
}
