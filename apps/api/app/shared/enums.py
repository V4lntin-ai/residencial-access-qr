from enum import Enum


class UserRole(str, Enum):
    ADMIN = "ADMIN"
    GUARD = "GUARD"
    RESIDENT = "RESIDENT"


class UserStatus(str, Enum):
    ACTIVE = "active"
    INACTIVE = "inactive"
    SUSPENDED = "suspended"


class InvitationType(str, Enum):
    OCCASIONAL = "occasional"
    FREQUENT = "frequent"
    EXTERNAL_SERVICE = "external_service"
    DELIVERY = "delivery"
    TRANSPORT = "transport"
    EMERGENCY = "emergency"
    DOMESTIC = "domestic"
    RECURRING = "recurring"


class InvitationStatus(str, Enum):
    ACTIVE = "active"
    EXPIRED = "expired"
    REVOKED = "revoked"
    EXHAUSTED = "exhausted"


class AccessResult(str, Enum):
    AUTHORIZED = "authorized"
    EXPIRED = "expired"
    NOT_YET_VALID = "not_yet_valid"
    REVOKED = "revoked"
    EXHAUSTED = "exhausted"
    OUT_OF_SCHEDULE = "out_of_schedule"
    NOT_FOUND = "not_found"
    INVALID_TOKEN = "invalid_token"
    DENIED = "denied"


class AccessEventType(str, Enum):
    ENTRY = "entry"
    EXIT = "exit"
