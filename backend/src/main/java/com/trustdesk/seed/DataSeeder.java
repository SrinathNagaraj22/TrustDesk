package com.trustdesk.seed;

import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.ObjectMapper;

import com.trustdesk.entity.Customer;
import com.trustdesk.entity.Order;
import com.trustdesk.entity.Ticket;
import com.trustdesk.entity.KnowledgeDocument;

import com.trustdesk.repository.CustomerRepository;
import com.trustdesk.repository.OrderRepository;
import com.trustdesk.repository.TicketRepository;
import com.trustdesk.repository.KnowledgeDocumentRepository;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;
import org.springframework.context.annotation.Profile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;

@Profile("!test")
@Component
public class DataSeeder implements CommandLineRunner {

    private final ObjectMapper objectMapper;
    private final CustomerRepository customerRepository;
    private final OrderRepository orderRepository;
    private final TicketRepository ticketRepository;
    private final KnowledgeDocumentRepository knowledgeDocumentRepository;

    @Value("${trustdesk.data-path:../data}")
    private String dataPath;

    public DataSeeder(
            ObjectMapper objectMapper,
            CustomerRepository customerRepository,
            OrderRepository orderRepository,
            TicketRepository ticketRepository,
            KnowledgeDocumentRepository knowledgeDocumentRepository
    ) {
        this.objectMapper = objectMapper;
        this.customerRepository = customerRepository;
        this.orderRepository = orderRepository;
        this.ticketRepository = ticketRepository;
        this.knowledgeDocumentRepository = knowledgeDocumentRepository;
    }



    @Override
    public void run(String... args) throws Exception {

        System.out.println("DATA PATH = " + dataPath);

        Path dataDirectory = Path.of(dataPath);

        if (!Files.exists(dataDirectory)) {
            throw new IllegalStateException(
                    "TrustDesk data directory not found: " + dataDirectory.toAbsolutePath()
            );
        }

        seedCustomers(dataDirectory);
        seedOrders(dataDirectory);
        seedTickets(dataDirectory);
        seedKnowledgeDocuments(dataDirectory);
    }

    private void seedKnowledgeDocuments(Path dataDirectory) throws IOException {

        if (knowledgeDocumentRepository.count() > 0) {
            System.out.println("Knowledge documents already seeded. Skipping.");
            return;
        }

        Path knowledgeDirectory = dataDirectory.resolve("knowledge_base");

        if (!Files.exists(knowledgeDirectory)) {
            throw new IllegalStateException(
                    "Knowledge base directory not found: "
                            + knowledgeDirectory.toAbsolutePath()
            );
        }

        List<Path> files = Files.list(knowledgeDirectory)
                .filter(path -> path.toString().endsWith(".md"))
                .toList();

        for (Path file : files) {
            KnowledgeDocument document = new KnowledgeDocument();

            document.setDocId(
                    file.getFileName()
                            .toString()
                            .replace(".md", "")
            );

            document.setTitle(
                    file.getFileName()
                            .toString()
                            .replace(".md", "")
                            .replace("_", " ")
            );

            document.setContent(Files.readString(file));
            document.setSourcePath(file.toString());

            knowledgeDocumentRepository.save(document);
        }

        System.out.println("Seeded " + files.size() + " knowledge documents.");
    }

    private void seedCustomers(Path dataDirectory) throws IOException {

        if (customerRepository.count() > 0) {
            System.out.println("Customers already seeded. Skipping.");
            return;
        }

        Path file = dataDirectory.resolve("customers.json");

        List<Customer> customers = objectMapper.readValue(
                file.toFile(),
                new TypeReference<List<Customer>>() {}
        );

        customerRepository.saveAll(customers);

        System.out.println("Seeded " + customers.size() + " customers.");
    }

    private void seedOrders(Path dataDirectory) throws IOException {

        if (orderRepository.count() > 0) {
            System.out.println("Orders already seeded. Skipping.");
            return;
        }

        Path file = dataDirectory.resolve("orders.json");

        List<Order> orders = objectMapper.readValue(
                file.toFile(),
                new TypeReference<List<Order>>() {}
        );

        orderRepository.saveAll(orders);

        System.out.println("Seeded " + orders.size() + " orders.");
    }

    private void seedTickets(Path dataDirectory) throws IOException {

        if (ticketRepository.count() > 0) {
            System.out.println("Tickets already seeded. Skipping.");
            return;
        }

        Path file = dataDirectory.resolve("tickets.json");

        List<Ticket> tickets = objectMapper.readValue(
                file.toFile(),
                new TypeReference<List<Ticket>>() {}
        );

        ticketRepository.saveAll(tickets);

        System.out.println("Seeded " + tickets.size() + " tickets.");
    }
}