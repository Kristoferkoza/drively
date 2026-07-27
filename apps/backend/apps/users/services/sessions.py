"""Taking a session back (L26-SEC).

Changing a password is what a person does when they believe someone else has
their session: a shared laptop, a device left signed in, a link that went to
the wrong inbox. Rewriting the password hash alone does not do it - the refresh
token issued before the change keeps minting access tokens until it expires on
its own, so the remediation the user just performed changes nothing for the
attacker.

Blacklisting the outstanding refresh tokens is what makes the change mean
something. Access tokens already issued stay valid until they expire (that is
what makes them cheap to verify), so the real window is one access-token
lifetime, not the refresh lifetime.
"""

from rest_framework_simplejwt.token_blacklist.models import BlacklistedToken, OutstandingToken


def revoke_user_refresh_tokens(user) -> int:
    """Blacklist every outstanding refresh token of ``user``.

    Returns how many were newly blacklisted. Already-blacklisted tokens are
    left alone, so calling this twice is not an error.
    """
    revoked = 0
    tokens = OutstandingToken.objects.filter(user=user).only("id")
    for token in tokens.iterator():
        _, created = BlacklistedToken.objects.get_or_create(token=token)
        if created:
            revoked += 1
    return revoked
