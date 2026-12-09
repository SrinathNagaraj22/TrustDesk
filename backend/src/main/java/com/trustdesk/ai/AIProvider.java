package com.trustdesk.ai;

import reactor.core.publisher.Flux;

public interface AIProvider {

    String generate(String prompt);

    default Flux<String> stream(String prompt) {
        return Flux.just(generate(prompt));
    }
}