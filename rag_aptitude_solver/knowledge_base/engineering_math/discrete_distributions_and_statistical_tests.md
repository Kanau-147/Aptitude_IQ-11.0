# Distributions and Statistical Tests

## Key Formulas

- **Total expectation and variance** — E[X]=E[E(X|Y)]; Var(X)=E[Var(X|Y)]+Var(E[X|Y]) for finite second moments.
- **Continuous uniform** — X∼U(a,b) gives E[X]=(a+b)/2 and Var(X)=(b−a)²/12.
- **Exponential waiting time** — For rate λ>0, P(T>t)=e⁻λᵗ for t≥0, with E[T]=1/λ and variance 1/λ².
- **One-sample t test** — For an independent normal sample with unknown variance, t=(x̄−μ₀)/(s/√n) with n−1 degrees of freedom.
- **Chi-square goodness of fit** — Test statistic Σ(O−E)²/E over categories with positive expected counts. Degrees of freedom account for estimated parameters and the total-count constraint.
- **Covariance and correlation** — Cov(X,Y)=E[XY]−E[X]E[Y]; Corr=Cov/(σXσY) if both standard deviations are nonzero.

## Worked Examples

### Total expectation and variance

Two equally likely conditional means 2 and 4 with conditional variance 1 give total variance 1+1=2.

### Continuous uniform

For U(0,6), mean=3 and variance=3.

### Exponential waiting time

Mean wait 5 minutes gives P(T>10)=e⁻².

### One-sample t test

n=16, mean 12, null mean 10, s=4 gives t=2 with 15 degrees of freedom.

### Chi-square goodness of fit

For observed (60,40) versus expected (50,50), statistic=4.

### Covariance and correlation

If Y=3X+1 and Var(X)=4, covariance=12 and correlation=1.
