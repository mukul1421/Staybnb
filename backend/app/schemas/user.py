from datetime import datetime
from typing import Annotated

from pydantic import BaseModel, ConfigDict, EmailStr, Field, StringConstraints


class LoginIn(BaseModel):
    email: EmailStr


class SignupIn(LoginIn):
    name: str = Field(min_length=1, max_length=80)


class SupabaseLoginIn(BaseModel):
    access_token: str = Field(min_length=1, max_length=8000)


class ProfileIn(BaseModel):
    name: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=80)]
    bio: Annotated[str, StringConstraints(strip_whitespace=True, max_length=500)] = ""
    languages: list[
        Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=30)]
    ] = Field(default_factory=list, max_length=8)


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    email: str
    avatar_url: str | None
    bio: str
    languages: list[str]
    is_host: bool
    is_superhost: bool
    created_at: datetime


class NotificationOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    type: str
    payload: dict[str, str]
    read_at: datetime | None
    created_at: datetime
