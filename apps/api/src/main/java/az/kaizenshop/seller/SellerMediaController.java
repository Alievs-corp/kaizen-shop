package az.kaizenshop.seller;

import az.kaizenshop.common.ApiResponse;
import az.kaizenshop.media.MediaService;
import az.kaizenshop.media.UploadedImage;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/seller/media")
@PreAuthorize("hasRole('SELLER')")
@SecurityRequirement(name = "bearerAuth")
public class SellerMediaController {

    private final MediaService media;

    public SellerMediaController(MediaService media) {
        this.media = media;
    }

    @PostMapping(path = "/images", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<UploadedImage> uploadImage(@RequestParam MultipartFile file) {
        return ApiResponse.ok(media.uploadImage(file));
    }
}
