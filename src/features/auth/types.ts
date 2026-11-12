import type { CurrentUser, LoginRequest } from "@/types/auth";
import type { UploadAvatarResponse, UserCreateRequest } from "@/types/user";

export type AuthMode = "login" | "register";

export type AuthSession =
  | {
      status: AuthSessionStatus.Loading;
      user: null;
    }
  | {
      status: AuthSessionStatus.Unauthenticated;
      user: null;
    }
  | {
      status: AuthSessionStatus.Authenticated;
      user: CurrentUser;
      avatar: string;
    }
  | {
      status: AuthSessionStatus.Error;
      user: null;
      message: string;
    };

export interface AuthContextValue {
  session: AuthSession;

  mode: AuthMode | null;
  isSubmitting: boolean;
  notice: string;

  openAuth: (mode?: AuthMode) => void;
  closeAuth: () => void;

  signIn: (data: LoginRequest) => Promise<void>;
  signUp: (data: UserCreateRequest) => Promise<void>;

  isUploadingAvatar: boolean;
  changeAvatar: (file: File) => Promise<UploadAvatarResponse>;

  logout: () => void;
  retrySession: () => void;
}

export enum AuthSessionStatus {
  Loading,
  Unauthenticated,
  Authenticated,
  Error,
}
