package az.kaizenshop.notification;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
@ConditionalOnProperty(name = "app.broadcasts.worker", havingValue = "true", matchIfMissing = true)
public class BroadcastWorker {

    private final BroadcastDispatcher dispatcher;

    public BroadcastWorker(BroadcastDispatcher dispatcher) {
        this.dispatcher = dispatcher;
    }

    @Scheduled(fixedDelayString = "PT5S", initialDelayString = "PT5S")
    public void deliver() {
        dispatcher.run();
    }
}
