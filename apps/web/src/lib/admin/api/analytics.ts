import type {
  CampaignRow,
  CategoryRow,
  DemandRow,
  Period,
  PlaceRow,
  ProductRow,
  PromoRow,
  SalesReport,
} from "../analytics";
import { adminApi } from "./base-api";

function report(name: string) {
  return ({ from, to }: Period) => ({ url: `admin/analytics/${name}`, params: { from, to } });
}

export const analyticsApi = adminApi.injectEndpoints({
  endpoints: (build) => ({
    getSalesReport: build.query<SalesReport, Period>({ query: report("sales"), providesTags: ["Analytics"] }),
    getProductReport: build.query<ProductRow[], Period>({ query: report("products"), providesTags: ["Analytics"] }),
    getCategoryReport: build.query<CategoryRow[], Period>({
      query: report("categories"),
      providesTags: ["Analytics"],
    }),
    getPlaceReport: build.query<PlaceRow[], Period>({ query: report("places"), providesTags: ["Analytics"] }),
    getCampaignReport: build.query<CampaignRow[], Period>({
      query: report("campaigns"),
      providesTags: ["Analytics"],
    }),
    getPromoReport: build.query<PromoRow[], Period>({ query: report("promo-codes"), providesTags: ["Analytics"] }),
    getDemandReport: build.query<DemandRow[], void>({
      query: () => "admin/analytics/wishlist",
      providesTags: ["Analytics"],
    }),
  }),
});

export const {
  useGetSalesReportQuery,
  useGetProductReportQuery,
  useGetCategoryReportQuery,
  useGetPlaceReportQuery,
  useGetCampaignReportQuery,
  useGetPromoReportQuery,
  useGetDemandReportQuery,
} = analyticsApi;
