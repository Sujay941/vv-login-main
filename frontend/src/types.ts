export interface PublicUser {
  id: string;
  name: string;
  email: string;
  dept: string;
}

export interface SignupBody {
  name: string;
  email: string;
  dept: string;
  password: string;
}

export interface LoginBody {
  email: string;
  password: string;
}

export interface DeleteAccountBody {
  email: string;
  password: string;
}

export interface UpdateProfileBody {
  currentEmail: string;
  name: string;
  email: string;
  dept: string;
  currentPassword: string;
  newPassword?: string;
  confirmPassword?: string;
}

export interface ApiResponse {
  message: string;
  user?: PublicUser;
}
