"""One exception type for every expected failure; main.py turns it into JSON."""


class AppError(Exception):
    def __init__(self, status: int, code: str, message: str) -> None:
        super().__init__(message)
        self.status = status
        self.code = code
        self.message = message


def not_found(what: str) -> AppError:
    return AppError(404, "not_found", f"{what} not found.")


def forbidden(message: str = "You don't have access to this.") -> AppError:
    return AppError(403, "forbidden", message)


def invalid(code: str, message: str) -> AppError:
    return AppError(422, code, message)


def conflict(code: str, message: str) -> AppError:
    return AppError(409, code, message)
