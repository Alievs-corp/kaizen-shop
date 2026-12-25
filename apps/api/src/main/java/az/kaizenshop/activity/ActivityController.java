package az.kaizenshop.activity;

import az.kaizenshop.activity.ActivityDtos.EntryRequest;
import az.kaizenshop.activity.ActivityDtos.EntryStatus;
import az.kaizenshop.activity.ActivityDtos.EventCard;
import az.kaizenshop.activity.ActivityDtos.EventDetail;
import az.kaizenshop.activity.ActivityDtos.GiveawayCard;
import az.kaizenshop.activity.ActivityDtos.GiveawayDetail;
import az.kaizenshop.activity.ActivityDtos.NewsCard;
import az.kaizenshop.activity.ActivityDtos.NewsDetail;
import az.kaizenshop.activity.ActivityDtos.OwnEntry;
import az.kaizenshop.activity.ActivityDtos.OwnRegistration;
import az.kaizenshop.activity.ActivityDtos.RegistrationStatus;
import az.kaizenshop.common.ApiResponse;
import az.kaizenshop.common.PageResponse;
import az.kaizenshop.security.CurrentUser;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class ActivityController {

    private final EventService events;
    private final GiveawayService giveaways;
    private final NewsService news;

    public ActivityController(EventService events, GiveawayService giveaways, NewsService news) {
        this.events = events;
        this.giveaways = giveaways;
        this.news = news;
    }

    @GetMapping("/activity/events")
    public ApiResponse<PageResponse<EventCard>> events(
            @RequestParam(defaultValue = "false") boolean past,
            @RequestParam(required = false) Integer page,
            @RequestParam(required = false) Integer size) {
        return ApiResponse.ok(events.list(past, page, size));
    }

    @GetMapping("/activity/events/{slug}")
    public ApiResponse<EventDetail> event(@PathVariable String slug) {
        return ApiResponse.ok(events.detail(slug));
    }

    @GetMapping("/activity/events/{slug}/registration")
    @SecurityRequirement(name = "bearerAuth")
    public ApiResponse<RegistrationStatus> registration(@PathVariable String slug) {
        return ApiResponse.ok(events.status(slug, CurrentUser.id()));
    }

    @PutMapping("/activity/events/{slug}/registration")
    @SecurityRequirement(name = "bearerAuth")
    public ApiResponse<RegistrationStatus> register(@PathVariable String slug) {
        return ApiResponse.ok(events.register(slug, CurrentUser.id()));
    }

    @DeleteMapping("/activity/events/{slug}/registration")
    @SecurityRequirement(name = "bearerAuth")
    public ApiResponse<RegistrationStatus> unregister(@PathVariable String slug) {
        return ApiResponse.ok(events.unregister(slug, CurrentUser.id()));
    }

    @GetMapping("/me/event-registrations")
    @SecurityRequirement(name = "bearerAuth")
    public ApiResponse<PageResponse<OwnRegistration>> ownRegistrations(
            @RequestParam(required = false) Integer page, @RequestParam(required = false) Integer size) {
        return ApiResponse.ok(events.own(CurrentUser.id(), page, size));
    }

    @GetMapping("/activity/giveaways")
    public ApiResponse<PageResponse<GiveawayCard>> giveaways(
            @RequestParam(required = false) Integer page, @RequestParam(required = false) Integer size) {
        return ApiResponse.ok(giveaways.list(page, size));
    }

    @GetMapping("/activity/giveaways/{slug}")
    public ApiResponse<GiveawayDetail> giveaway(@PathVariable String slug) {
        return ApiResponse.ok(giveaways.detail(slug));
    }

    @GetMapping("/activity/giveaways/{slug}/entry")
    @SecurityRequirement(name = "bearerAuth")
    public ApiResponse<EntryStatus> entry(@PathVariable String slug) {
        return ApiResponse.ok(giveaways.status(slug, CurrentUser.id()));
    }

    @PostMapping("/activity/giveaways/{slug}/entry")
    @ResponseStatus(HttpStatus.CREATED)
    @SecurityRequirement(name = "bearerAuth")
    public ApiResponse<EntryStatus> enter(@PathVariable String slug, @Valid @RequestBody EntryRequest request) {
        return ApiResponse.ok(giveaways.enter(slug, CurrentUser.id(), request.answer()));
    }

    @GetMapping("/me/giveaway-entries")
    @SecurityRequirement(name = "bearerAuth")
    public ApiResponse<PageResponse<OwnEntry>> ownEntries(
            @RequestParam(required = false) Integer page, @RequestParam(required = false) Integer size) {
        return ApiResponse.ok(giveaways.own(CurrentUser.id(), page, size));
    }

    @GetMapping("/activity/news")
    public ApiResponse<PageResponse<NewsCard>> news(
            @RequestParam(required = false) Integer page, @RequestParam(required = false) Integer size) {
        return ApiResponse.ok(news.list(page, size));
    }

    @GetMapping("/activity/news/{slug}")
    public ApiResponse<NewsDetail> newsPost(@PathVariable String slug) {
        return ApiResponse.ok(news.detail(slug));
    }
}
