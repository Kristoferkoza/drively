def get_wrong_option_key(question):
    return next(
        option.key
        for option in question.options.all()
        if option.key != question.correct_answer
    )


def get_wrong_snapshot_option_key(session_question):
    return next(
        option["key"]
        for option in session_question.snapshot_options
        if option["key"] != session_question.snapshot_correct_answer
    )
