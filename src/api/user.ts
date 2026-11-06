import {
  httpDownload,
  httpRequest,
  httpUpload,
  type RequestOptions,
} from "@/lib/http";
import type {
  UploadAvatarResponse,
  UserCreateRequest,
  UserResponse,
  MeDetailResponse
} from "@/types/user";

export const createUser = (data: UserCreateRequest) =>
  httpRequest<UserResponse>("/user/create", data, {
    method: "POST",
    headers: { Authorization: false },
  });

export function uploadAvatar(file: File, options?: RequestOptions) {
  const data = new FormData();
  data.append("file", file);
  return httpUpload<UploadAvatarResponse>("/user/uploadAvatar", data, options);
}

// 头像读取也需要 Bearer token，取 Blob 后用 URL.createObjectURL 展示。
export const downloadAvatar = (
  userId: string | number,
  options?: RequestOptions,
) => httpDownload(`/user/${userId}/avatar`, undefined, options);


export function getMeDetail(){
  return httpRequest<MeDetailResponse>("/user/meDetail")
}