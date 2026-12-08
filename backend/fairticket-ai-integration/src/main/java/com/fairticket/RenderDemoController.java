package com.fairticket;

import java.net.URI;
import java.util.Collections;
import javax.servlet.http.HttpServletRequest;
import org.springframework.context.annotation.Profile;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.core.io.ClassPathResource;
import org.springframework.core.io.Resource;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@Profile("render-demo")
public class RenderDemoController {

    @GetMapping("/health")
    public ResponseEntity<?> health() {
        return ResponseEntity.ok()
                .header(HttpHeaders.CACHE_CONTROL, "no-store")
                .body(Collections.singletonMap("status", "UP"));
    }

    @GetMapping(value = {"/stagey", "/stagey/"}, produces = MediaType.TEXT_HTML_VALUE)
    public ResponseEntity<Resource> stageyIndex() {
        return ResponseEntity.ok()
                .contentType(MediaType.TEXT_HTML)
                .body(new ClassPathResource("static/stagey/index.html"));
    }

    @GetMapping("/")
    public ResponseEntity<Void> root(HttpServletRequest request) {
        return ResponseEntity.status(302)
                .location(URI.create(request.getContextPath() + "/stagey/"))
                .build();
    }
}
