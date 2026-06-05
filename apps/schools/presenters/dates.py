"""Formatting helpers for school API payloads."""


def format_availability_time(value):
    return value.strftime("%H:%M")
