package az.kaizenshop.activity;

import az.kaizenshop.support.CustomerTest;
import java.time.Instant;
import java.util.HashMap;
import java.util.Map;

abstract class ActivityTest extends CustomerTest {

    protected static final String EVENTS = "/admin/activity/events";
    protected static final String GIVEAWAYS = "/admin/activity/giveaways";
    protected static final String NEWS = "/admin/activity/news";

    protected static Map<String, Object> event(String title, Integer capacity) {
        Map<String, Object> event = new HashMap<>();
        event.put("kind", "MEETUP");
        event.put("title", text(title));
        event.put("summary", text("Summary"));
        event.put("description", text("Description"));
        event.put("place", text("Place"));
        event.put("accent", "cobalt");
        event.put("startsAt", in(48).toString());
        event.put("endsAt", in(50).toString());
        event.put("registrationClosesAt", in(47).toString());
        event.put("capacity", capacity);
        event.put("active", true);
        event.put("cancelled", false);
        return event;
    }

    protected static Map<String, Object> giveaway(String title, String kind, int winners) {
        Map<String, Object> giveaway = new HashMap<>();
        giveaway.put("kind", kind);
        giveaway.put("title", text(title));
        giveaway.put("prize", text("Prize"));
        giveaway.put("rules", text("Rules"));
        giveaway.put("accent", "cobalt");
        giveaway.put("opensAt", in(-2).toString());
        giveaway.put("closesAt", in(2).toString());
        giveaway.put("winnerCount", winners);
        giveaway.put("active", true);
        return giveaway;
    }

    protected static Map<String, Object> news(String title, Instant publishedAt) {
        Map<String, Object> news = new HashMap<>();
        news.put("title", text(title));
        news.put("summary", text("Summary"));
        news.put("body", text("Body"));
        news.put("accent", "cobalt");
        news.put("publishedAt", publishedAt.toString());
        news.put("active", true);
        return news;
    }
}
