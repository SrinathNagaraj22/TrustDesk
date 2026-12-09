package com.trustdesk.ai;

import org.springframework.ai.chat.client.ChatClient;
import org.springframework.stereotype.Component;
import reactor.core.publisher.Flux;

@Component
public class OpenRouterAIProvider implements AIProvider {

    private final ChatClient chatClient;

    public OpenRouterAIProvider(ChatClient.Builder builder) {
        this.chatClient = builder.build();
    }

    @Override
    public String generate(String prompt) {
        return chatClient
                .prompt()
                .user(prompt)
                .call()
                .content();
    }

    @Override
    public Flux<String> stream(String prompt) {
        return chatClient
                .prompt()
                .user(prompt)
                .stream()
                .content();
    }
}