# Reading the driver zone shares the catalogue's budget (L26-DZ-04). Both are
# public content reads served through one server-rendering address, so a second
# scope would only split the same traffic across two counters.
PUBLIC_CONTENT_THROTTLE_SCOPE = "public_discovery"
