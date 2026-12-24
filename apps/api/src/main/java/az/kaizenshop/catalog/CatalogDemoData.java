package az.kaizenshop.catalog;

import az.kaizenshop.common.LocalizedText;
import java.util.List;

final class CatalogDemoData {

    record Group(String slug, LocalizedText name, String accent) {
    }

    record Stock(String size, int quantity) {
    }

    record Item(
            String slug,
            String category,
            String franchise,
            LocalizedText name,
            LocalizedText description,
            String price,
            String compareAtPrice,
            boolean isNew,
            int popularity,
            String rating,
            int ratingCount,
            List<Stock> stock,
            List<ProductAttribute> attributes) {
    }

    static final List<Group> CATEGORIES = List.of(
            new Group("fiqurlar", text("Fiqurlar", "Фигурки", "Figures"), "cobalt"),
            new Group("geyim", text("Geyim", "Одежда", "Apparel"), "sakura"),
            new Group("aksesuarlar", text("Aksesuarlar", "Аксессуары", "Accessories"), "sun"),
            new Group("manqa", text("Manqa və artbuklar", "Манга и артбуки", "Manga and artbooks"), "mint"),
            new Group("poster-dekor", text("Poster və dekor", "Постеры и декор", "Posters and decor"), "cobalt"),
            new Group(
                    "plus-oyuncaqlar",
                    text("Plüş oyuncaqlar", "Плюшевые игрушки", "Plushies"),
                    "sakura"));

    static final List<Group> FRANCHISES = List.of(
            new Group("neon-ronin", LocalizedText.same("Neon Ronin"), "cobalt"),
            new Group(
                    "sakura-protocol",
                    text("Sakura Protokolu", "Протокол Сакура", "Sakura Protocol"),
                    "sakura"),
            new Group("moon-blade", text("Ay Qılıncı", "Лунный клинок", "Moon Blade"), "sun"),
            new Group(
                    "sky-dragon-academy",
                    text("Göy Əjdaha Akademiyası", "Академия небесного дракона", "Sky Dragon Academy"),
                    "mint"));

    static final List<Item> PRODUCTS = List.of(
            new Item(
                    "neon-ronin-figure",
                    "fiqurlar",
                    "neon-ronin",
                    text("Neon Ronin fiquru", "Фигурка Neon Ronin", "Neon Ronin figure"),
                    text(
                            "Neon işıqları altında döyüş duruşu alan Neon Ronin əl ilə rənglənmiş detalları ilə "
                                    + "seçilir. Möhkəm altlıq fiquru rəfdə və iş masasında sabit saxlayır.",
                            "Neon Ronin в боевой стойке под неоновыми огнями с деталями ручной покраски. "
                                    + "Прочная подставка надёжно держит фигурку на полке или рабочем столе.",
                            "Neon Ronin strikes a battle stance with hand-painted details under neon light. "
                                    + "A sturdy base keeps the figure steady on a shelf or a desk."),
                    "89.00",
                    null,
                    false,
                    96,
                    "4.90",
                    48,
                    one(14),
                    List.of(
                            attribute("Hündürlük", "Высота", "Height", "24 sm", "24 см", "24 cm"),
                            attribute("Material", "Материал", "Material", "PVC", "ПВХ", "PVC"),
                            attribute("Altlıq", "Подставка", "Base", "Daxildir", "В комплекте", "Included"))),
            new Item(
                    "sakura-protocol-figure",
                    "fiqurlar",
                    "sakura-protocol",
                    text("Sakura Protokolu fiquru", "Фигурка «Протокол Сакура»", "Sakura Protocol figure"),
                    text(
                            "Sakura Protokolu agentinin dinamik pozada hazırlanmış fiquru yeni kolleksiyanın əsas "
                                    + "parçasıdır. Çəhrayı effekt elementləri və ayrıca altlıq səhnəni tamamlayır.",
                            "Фигурка агента «Протокола Сакура» в динамичной позе возглавляет новую коллекцию. "
                                    + "Розовые эффекты и отдельная подставка дополняют композицию.",
                            "A Sakura Protocol agent caught mid-action leads the new collection. "
                                    + "Pink effect parts and a separate base complete the scene."),
                    "94.00",
                    null,
                    true,
                    60,
                    "4.70",
                    12,
                    one(11),
                    List.of(
                            attribute("Hündürlük", "Высота", "Height", "22 sm", "22 см", "22 cm"),
                            attribute("Material", "Материал", "Material", "PVC və ABS", "ПВХ и ABS", "PVC and ABS"))),
            new Item(
                    "ronin-hoodie",
                    "geyim",
                    "neon-ronin",
                    text("Ronin hudi", "Худи Ronin", "Ronin hoodie"),
                    text(
                            "Arxasında Neon Ronin çapı olan isti və yumşaq hudi gündəlik geyim üçündür. "
                                    + "Kenquru cibi və tənzimlənən başlığı var.",
                            "Тёплое мягкое худи с принтом Neon Ronin на спине для повседневной носки. "
                                    + "Есть карман-кенгуру и регулируемый капюшон.",
                            "A warm, soft hoodie with a Neon Ronin print across the back, made for every day. "
                                    + "It has a kangaroo pocket and an adjustable hood."),
                    "69.00",
                    "79.00",
                    false,
                    94,
                    "4.80",
                    36,
                    sizes(8, 12, 10, 6),
                    List.of(
                            attribute(
                                    "Tərkib",
                                    "Состав",
                                    "Fabric",
                                    "80% pambıq, 20% poliester",
                                    "80% хлопок, 20% полиэстер",
                                    "80% cotton, 20% polyester"),
                            attribute("Kəsim", "Крой", "Fit", "Geniş", "Оверсайз", "Oversized"),
                            attribute(
                                    "Qulluq",
                                    "Уход",
                                    "Care",
                                    "30°C-də yuyulur",
                                    "Стирка при 30°C",
                                    "Wash at 30°C"))),
            new Item(
                    "dragon-academy-tee",
                    "geyim",
                    "sky-dragon-academy",
                    text(
                            "Göy Əjdaha Akademiyası futbolkası",
                            "Футболка Академии небесного дракона",
                            "Sky Dragon Academy tee"),
                    text(
                            "Akademiya emblemi olan pambıq futbolka isti günlər üçün rahat seçimdir. "
                                    + "Çap yuyulduqdan sonra da rəngini saxlayır.",
                            "Хлопковая футболка с эмблемой академии удобна в тёплые дни. "
                                    + "Принт сохраняет цвет после стирки.",
                            "A cotton tee with the academy crest, an easy pick for warm days. "
                                    + "The print keeps its colour after washing."),
                    "29.00",
                    null,
                    true,
                    48,
                    "4.50",
                    9,
                    sizes(15, 20, 18, 9),
                    List.of(
                            attribute("Tərkib", "Состав", "Fabric", "100% pambıq", "100% хлопок", "100% cotton"),
                            attribute("Kəsim", "Крой", "Fit", "Klassik", "Прямой", "Regular"))),
            new Item(
                    "moon-blade-keychain",
                    "aksesuarlar",
                    "moon-blade",
                    text("Ay Qılıncı açarlığı", "Брелок «Лунный клинок»", "Moon Blade keychain"),
                    text(
                            "Ay Qılıncının kiçik metal surəti açarları və çantanı bəzəmək üçündür. "
                                    + "Möhkəm halqa gündəlik istifadəyə davam gətirir.",
                            "Миниатюрная металлическая копия Лунного клинка для ключей или рюкзака. "
                                    + "Прочное кольцо выдерживает ежедневное использование.",
                            "A small metal replica of the Moon Blade for your keys or bag. "
                                    + "The sturdy ring holds up to daily use."),
                    "8.50",
                    null,
                    false,
                    91,
                    "4.60",
                    57,
                    one(60),
                    List.of(
                            attribute("Uzunluq", "Длина", "Length", "9 sm", "9 см", "9 cm"),
                            attribute(
                                    "Material",
                                    "Материал",
                                    "Material",
                                    "Sink ərintisi",
                                    "Цинковый сплав",
                                    "Zinc alloy"))),
            new Item(
                    "protocol-pin-set",
                    "aksesuarlar",
                    "sakura-protocol",
                    text(
                            "Sakura Protokolu nişan dəsti",
                            "Набор значков «Протокол Сакура»",
                            "Sakura Protocol pin set"),
                    text(
                            "Komandanın simvollarını əks etdirən dörd emal nişandan ibarət dəst. "
                                    + "Onları gödəkçəyə, çantaya və ya lövhəyə taxmaq olar.",
                            "Набор из четырёх эмалевых значков с символами команды. "
                                    + "Их можно носить на куртке и рюкзаке или закрепить на доске.",
                            "A set of four enamel pins showing the team emblems. "
                                    + "Wear them on a jacket or a bag, or fix them to a board."),
                    "14.00",
                    null,
                    true,
                    42,
                    "4.40",
                    8,
                    one(35),
                    List.of(
                            attribute("Say", "Количество", "Pieces", "4", "4", "4"),
                            attribute(
                                    "Material",
                                    "Материал",
                                    "Material",
                                    "Metal və emal",
                                    "Металл и эмаль",
                                    "Metal and enamel"))),
            new Item(
                    "academy-backpack",
                    "aksesuarlar",
                    "sky-dragon-academy",
                    text("Akademiya bel çantası", "Рюкзак Академии", "Academy backpack"),
                    text(
                            "Noutbuk bölməsi olan akademiya çantası dərs və səfər üçün kifayət qədər tutumludur. "
                                    + "Suya davamlı parça yüngül yağışda əşyalarınızı qoruyur.",
                            "Рюкзак академии с отделением для ноутбука вмещает всё для учёбы и поездок. "
                                    + "Водоотталкивающая ткань защищает вещи под лёгким дождём.",
                            "The academy backpack has a laptop sleeve and room for class or travel. "
                                    + "Water-repellent fabric protects your things in light rain."),
                    "59.00",
                    null,
                    false,
                    35,
                    "4.30",
                    14,
                    one(12),
                    List.of(
                            attribute("Həcm", "Объём", "Capacity", "22 L", "22 л", "22 L"),
                            attribute(
                                    "Noutbuk",
                                    "Ноутбук",
                                    "Laptop",
                                    "15.6 düymədək",
                                    "До 15,6 дюйма",
                                    "Up to 15.6 inches"))),
            new Item(
                    "ronin-mug",
                    "aksesuarlar",
                    "neon-ronin",
                    text("Ronin fincanı", "Кружка Ronin", "Ronin mug"),
                    text(
                            "Neon Ronin təsvirli keramika fincan isti içkilər üçündür. "
                                    + "Çap hər iki tərəfdən görünür.",
                            "Керамическая кружка с изображением Neon Ronin для горячих напитков. "
                                    + "Принт виден с обеих сторон.",
                            "A ceramic mug with Neon Ronin art for your hot drinks. "
                                    + "The print shows on both sides."),
                    "18.00",
                    null,
                    false,
                    55,
                    "4.50",
                    22,
                    one(40),
                    List.of(
                            attribute("Həcm", "Объём", "Capacity", "330 ml", "330 мл", "330 ml"),
                            attribute("Material", "Материал", "Material", "Keramika", "Керамика", "Ceramic"))),
            new Item(
                    "moon-blade-manga",
                    "manqa",
                    "moon-blade",
                    text("Ay Qılıncı manqası, 1-ci cild", "Манга «Лунный клинок», том 1", "Moon Blade manga, vol. 1"),
                    text(
                            "Birinci cild Ay Qılıncı hekayəsini və gənc qılıncoynadanın ilk sınağını açır. "
                                    + "Ağ-qara səhifələr rəngli üz qabığı ilə tamamlanır.",
                            "Первый том открывает историю «Лунного клинка» и первое испытание юного мечника. "
                                    + "Чёрно-белые страницы дополняет цветная обложка.",
                            "The first volume opens the Moon Blade story with a young swordsman's first trial. "
                                    + "Black and white pages come with a colour cover."),
                    "12.90",
                    null,
                    false,
                    89,
                    "4.80",
                    41,
                    one(50),
                    List.of(
                            attribute("Səhifə", "Страниц", "Pages", "192", "192", "192"),
                            attribute("Format", "Формат", "Format", "13 × 18 sm", "13 × 18 см", "13 × 18 cm"))),
            new Item(
                    "ronin-artbook",
                    "manqa",
                    "neon-ronin",
                    text("Neon Ronin artbuku", "Артбук Neon Ronin", "Neon Ronin artbook"),
                    text(
                            "Artbukda personaj eskizləri, şəhər fonları və rəngli illüstrasiyalar toplanıb. "
                                    + "Sərt üz qabığı kitabı uzun müddət qoruyur.",
                            "В артбуке собраны эскизы персонажей, городские фоны и цветные иллюстрации. "
                                    + "Твёрдый переплёт надолго сохраняет книгу.",
                            "The artbook collects character sketches, city backgrounds and colour illustrations. "
                                    + "A hard cover keeps it in good shape for years."),
                    "34.00",
                    null,
                    true,
                    38,
                    "4.90",
                    7,
                    one(16),
                    List.of(
                            attribute("Səhifə", "Страниц", "Pages", "128", "128", "128"),
                            attribute("Üz qabığı", "Обложка", "Cover", "Sərt", "Твёрдая", "Hardcover"))),
            new Item(
                    "sakura-poster-set",
                    "poster-dekor",
                    "sakura-protocol",
                    text(
                            "Sakura Protokolu poster dəsti",
                            "Набор постеров «Протокол Сакура»",
                            "Sakura Protocol poster set"),
                    text(
                            "Üç posterdən ibarət dəst komandanın əsas səhnələrini otağınıza gətirir. "
                                    + "Mat kağız işıqda parıldamır.",
                            "Набор из трёх постеров переносит ключевые сцены команды в вашу комнату. "
                                    + "Матовая бумага не бликует при свете.",
                            "A set of three posters that brings the team's key scenes to your room. "
                                    + "The matte paper does not glare under light."),
                    "22.00",
                    null,
                    false,
                    30,
                    "4.20",
                    11,
                    one(25),
                    List.of(
                            attribute("Say", "Количество", "Pieces", "3", "3", "3"),
                            attribute("Ölçü", "Размер", "Size", "A3", "A3", "A3"))),
            new Item(
                    "neon-sign-lamp",
                    "poster-dekor",
                    "neon-ronin",
                    text("Neon Ronin neon lampası", "Неоновая лампа Neon Ronin", "Neon Ronin sign lamp"),
                    text(
                            "Neon Ronin loqosu formasında LED lampa otağa yumşaq işıq verir. "
                                    + "Onu divardan asmaq və ya rəfə qoymaq olar.",
                            "Светодиодная лампа в форме логотипа Neon Ronin наполняет комнату мягким светом. "
                                    + "Её можно повесить на стену или поставить на полку.",
                            "An LED lamp shaped like the Neon Ronin logo that fills a room with soft light. "
                                    + "Hang it on a wall or stand it on a shelf."),
                    "45.00",
                    null,
                    false,
                    50,
                    "4.70",
                    19,
                    one(3),
                    List.of(
                            attribute("Qidalanma", "Питание", "Power", "USB", "USB", "USB"),
                            attribute("En", "Ширина", "Width", "30 sm", "30 см", "30 cm"))),
            new Item(
                    "kitsune-plush",
                    "plus-oyuncaqlar",
                    "moon-blade",
                    text("Kitsune plüş oyuncağı", "Плюшевая кицунэ", "Kitsune plush"),
                    text(
                            "Ay Qılıncı aləmindən olan yumşaq quyruqlu kitsune qucaqlamaq üçün yaradılıb. "
                                    + "İçində hipoallergen doldurucu var.",
                            "Кицунэ из мира «Лунного клинка» с мягкими хвостами создана для объятий. "
                                    + "Внутри гипоаллергенный наполнитель.",
                            "A soft-tailed kitsune from the Moon Blade world, made for hugging. "
                                    + "It is filled with hypoallergenic stuffing."),
                    "36.00",
                    null,
                    true,
                    93,
                    "4.90",
                    33,
                    one(18),
                    List.of(
                            attribute("Hündürlük", "Высота", "Height", "30 sm", "30 см", "30 cm"),
                            attribute("Material", "Материал", "Material", "Plüş", "Плюш", "Plush"))),
            new Item(
                    "dragon-plush",
                    "plus-oyuncaqlar",
                    "sky-dragon-academy",
                    text("Əjdaha plüş oyuncağı", "Плюшевый дракон", "Dragon plush"),
                    text(
                            "Akademiyanın göy əjdahası kiçik qanadları və tikmə gözləri ilə hazırlanıb. "
                                    + "Kolleksiya rəfində də, yataq üzərində də gözəl görünür.",
                            "Небесный дракон академии с маленькими крыльями и вышитыми глазами. "
                                    + "Он хорошо смотрится и на полке коллекционера, и на кровати.",
                            "The academy's sky dragon with little wings and embroidered eyes. "
                                    + "It looks great on a collector's shelf or on a bed."),
                    "42.00",
                    null,
                    false,
                    45,
                    "4.60",
                    15,
                    one(0),
                    List.of(
                            attribute("Uzunluq", "Длина", "Length", "35 sm", "35 см", "35 cm"),
                            attribute("Material", "Материал", "Material", "Plüş", "Плюш", "Plush"))));

    private CatalogDemoData() {
    }

    private static LocalizedText text(String az, String ru, String en) {
        return LocalizedText.of(az, ru, en);
    }

    private static ProductAttribute attribute(
            String nameAz, String nameRu, String nameEn, String valueAz, String valueRu, String valueEn) {
        return new ProductAttribute(text(nameAz, nameRu, nameEn), text(valueAz, valueRu, valueEn));
    }

    private static List<Stock> one(int quantity) {
        return List.of(new Stock("", quantity));
    }

    private static List<Stock> sizes(int small, int medium, int large, int extraLarge) {
        return List.of(
                new Stock("S", small),
                new Stock("M", medium),
                new Stock("L", large),
                new Stock("XL", extraLarge));
    }
}
