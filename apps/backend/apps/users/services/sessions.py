"""Taking a session back.

A rewritten password hash alone changes nothing for whoever holds the old refresh token, which keeps minting access tokens until it expires, so blacklisting the outstanding ones is what makes the change mean something; already-issued access tokens stay valid, so the window is one access lifetime.
"""

from rest_framework_simplejwt.token_blacklist.models import BlacklistedToken, OutstandingToken


def revoke_user_refresh_tokens(user) -> int:
    """Blacklist every outstanding refresh token of ``user``.

    Already-blacklisted tokens are left alone, so calling this twice is not an error.
    """
    revoked = 0
    tokens = OutstandingToken.objects.filter(user=user).only("id")
    for token in tokens.iterator():
        _, created = BlacklistedToken.objects.get_or_create(token=token)
        if created:
            revoked += 1
    return revoked
