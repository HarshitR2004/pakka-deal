import sarvam


async def _neutral(_, questions, *__):
    return dict.fromkeys(questions, 0.0)


sarvam.feel = _neutral  # no test may reach Prism
