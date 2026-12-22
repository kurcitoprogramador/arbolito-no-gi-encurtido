# Statistical methods

How the project turns match counts into success rates, and what those rates can and cannot say.

## Data

Finished and attempted counts per technique from the ADCC World Championships of 2022 and 2024 (111 and 124 matches), taken from the independent counts by The Grappling Conjecture. Neither ADCC nor IBJJF publishes success rates per technique. Links and evidence levels are in [fuentes_estadisticas.md](fuentes_estadisticas.md) (Spanish).

## 1. Raw rate and Wilson interval (shown in the app)

The raw rate is `finishes / attempts`. The app adds a 95% **Wilson score interval**, which behaves better than the usual normal approximation when samples are small or rates are near 0. Techniques with fewer than 20 attempts are flagged as low sample.

## 2. Beta-binomial model with partial pooling 

Raw rates mislead when samples are small. Duck under and bodylock both show 42.9%, but the first rests on 7 attempts and the second on 49. An **empirical-Bayes beta-binomial model** handles that:

```
k_i | p_i  ~  Binomial(n_i, p_i)
p_i        ~  Beta(mu * kappa, (1 - mu) * kappa)
```

- `k_i`, `n_i`: finishes and attempts of technique *i*.
- `mu`: average success rate of the group. `kappa`: how strongly the group informs each technique, measured in pseudo-attempts.
- `mu` and `kappa` are fitted by maximum marginal likelihood, separately for takedowns and submissions.

The posterior mean is a weighted average of the technique's own rate and the group mean:

```
E[p_i | data] = (k_i + mu * kappa) / (n_i + kappa)
```

This is **shrinkage**: with few attempts the estimate moves towards the group; with many it barely moves. Duck under drops from 42.9% to 30.9%, while single leg, with 382 attempts, goes from 14.9% to 15.1%.

The same posteriors give direct comparisons, such as the probability that bodylock has a higher underlying rate than single leg. Full tables: [modelo-bayes.md](modelo-bayes.md). To reproduce them:

```bash
python scripts/modelo_bayes.py
```

For submissions the fitted prior is `mu` = 17.3% and `kappa` = 20.5; for takedowns, 22.8% and 10.4.

In the app, the takedown chapter shows the modelled rate of each takedown. The Statistics tab has two tables, one for takedowns and one for submissions, with the raw rate, its Wilson interval and the posterior mean, plus pairwise comparisons ("duels") that give the posterior probability that one technique has a higher underlying rate than another. For example, rear naked choke (*hadaka jime*) over guillotine comes out above 99%, while kouchi gari over de ashi barai is only 73%, which the app reports as inconclusive.

## 3. Decision graph

Positions are nodes and actions are directed edges, labelled by who acts, type and difficulty. Paths to a finish use breadth-first search, so they minimise the number of steps; ties favour basic techniques. The graph is **not** a fitted Markov chain: there are no public transition counts for these positions, so the app shows no transition probabilities. Lamas et al. (2023) fitted a Markov model to ADCC 2019 and is cited as context.

## 4. Spaced repetition in the test

The test uses a **Leitner system** with intervals of 1, 3, 7, 16 and 35 days. A fast correct answer moves a card up one box; a mistake moves it down two and repeats it in the same session. It also stores a **confusion count** for each pair of answers, and shows again the pairs you mix up most. It is a rule-based scheduler, not a trained model.

## Limitations

- **Elite population.** The rates describe ADCC competitors. There are no public white-belt data, so they do not predict anyone's own success.
- **Attempts are not independent.** The same athlete contributes several, and the model does not adjust for athlete, opponent or weight class. Real uncertainty is larger than the intervals suggest.
- **Selection.** Athletes choose when to attempt a technique. A mat return starts from back control, so its rate is not comparable to a shot from open space.
- **Empirical Bayes** treats `mu` and `kappa` as known once fitted, which also makes the intervals slightly narrow.
- **Counting.** What counts as an attempt was decided by the original counter.
