class NotFoundError(Exception):
    """Raised by services when a requested resource does not exist."""

    def __init__(self, message: str = "Not found") -> None:
        super().__init__(message)
        self.message = message


class ConflictError(Exception):
    """Raised when a request clashes with existing data (e.g. duplicate email)."""

    def __init__(self, message: str = "Conflict") -> None:
        super().__init__(message)
        self.message = message


class UnauthorizedError(Exception):
    """Raised when credentials or tokens are missing, invalid or expired."""

    def __init__(self, message: str = "Not authenticated") -> None:
        super().__init__(message)
        self.message = message


class ForbiddenError(Exception):
    """Raised when the caller is signed in but their role may not do this."""

    def __init__(self, message: str = "Forbidden") -> None:
        super().__init__(message)
        self.message = message
