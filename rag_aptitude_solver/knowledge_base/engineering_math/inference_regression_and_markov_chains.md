# Inference Regression and Markov Chains

## Key Formulas

- **Confidence intervals** — For a normal population with known σ, mean interval is x̄±z₁₋α⁄₂σ/√n. For unknown σ in a normal sample, use t with n−1 degrees of freedom and s.
- **Correlation and regression** — r=Sxy/√(SxxSyy), slope b=Sxy/Sxx, intercept a=ȳ−b x̄ for Sxx>0.
- **Expected conditional value** — E[X]=E[E(X|Y)] when the expectations exist.
- **Markov transitions** — For row distributions pₙ=p₀Pⁿ. A stationary distribution π satisfies πP=π and Σπᵢ=1.
- **Poisson arrivals** — Over duration t at constant rate λ, count N(t) has mean λt and zero-arrival probability e⁻λᵗ.

## Worked Examples

### Confidence intervals

With mean 50, known σ=10 and n=100, the 95% interval is 50±1.96.

### Correlation and regression

For x=(1,2,3), y=(3,5,7), b=2 and a=1.

### Expected conditional value

Two equally likely groups with means 4 and 10 have overall mean 7.

### Markov transitions

With P=[[0.8,0.2],[0.3,0.7]], stationary π=(0.6,0.4).

### Poisson arrivals

At 2 calls per minute, no call in one minute has probability e⁻²≈0.1353.
