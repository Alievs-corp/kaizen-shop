package az.kaizenshop.support;

import az.kaizenshop.common.BaseEntity;
import az.kaizenshop.common.LocalizedText;
import jakarta.persistence.AttributeOverride;
import jakarta.persistence.Column;
import jakarta.persistence.Embedded;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Entity
@Table(name = "faq_entries")
public class FaqEntry extends BaseEntity {

    @Embedded
    @AttributeOverride(name = "az", column = @Column(name = "question_az", nullable = false, length = 300))
    @AttributeOverride(name = "ru", column = @Column(name = "question_ru", nullable = false, length = 300))
    @AttributeOverride(name = "en", column = @Column(name = "question_en", nullable = false, length = 300))
    private LocalizedText question = LocalizedText.empty();

    @Embedded
    @AttributeOverride(name = "az", column = @Column(name = "answer_az", nullable = false, length = 2000))
    @AttributeOverride(name = "ru", column = @Column(name = "answer_ru", nullable = false, length = 2000))
    @AttributeOverride(name = "en", column = @Column(name = "answer_en", nullable = false, length = 2000))
    private LocalizedText answer = LocalizedText.empty();

    @Column(nullable = false, length = 500)
    private String keywords = "";

    @Column(name = "sort_order", nullable = false)
    private int sortOrder;

    @Column(nullable = false)
    private boolean active = true;
}
