import type { Page } from "@/lib/api/types";

import { accountParams, type StaffCreate, type StaffListArgs, type StaffMember, type StaffUpdate } from "../accounts";
import { adminApi } from "./base-api";

function address(id: string): string {
  return `admin/staff/${encodeURIComponent(id)}`;
}

export const staffApi = adminApi.injectEndpoints({
  endpoints: (build) => ({
    getStaff: build.query<Page<StaffMember>, StaffListArgs>({
      query: (args) => ({ url: "admin/staff", params: accountParams(args) }),
      providesTags: ["Staff"],
    }),
    getStaffMember: build.query<StaffMember, string>({
      query: address,
      providesTags: ["Staff"],
    }),
    createStaff: build.mutation<StaffMember, StaffCreate>({
      query: (body) => ({ url: "admin/staff", method: "POST", body }),
      invalidatesTags: ["Staff", "Customer", "Dashboard"],
    }),
    updateStaff: build.mutation<StaffMember, { id: string; body: StaffUpdate }>({
      query: ({ id, body }) => ({ url: address(id), method: "PUT", body }),
      invalidatesTags: ["Staff"],
    }),
    removeStaff: build.mutation<null, string>({
      query: (id) => ({ url: address(id), method: "DELETE" }),
      invalidatesTags: ["Staff", "Customer", "Dashboard"],
    }),
  }),
});

export const {
  useGetStaffQuery,
  useGetStaffMemberQuery,
  useCreateStaffMutation,
  useUpdateStaffMutation,
  useRemoveStaffMutation,
} = staffApi;
