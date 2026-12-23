# Laplace Z Transform and Signal Identities

## Key Formulas

- **Laplace standard pairs** — L{1}=1/s, L{tⁿ}=n!/sⁿ⁺¹ for integer n≥0, L{sin ωt}=ω/(s²+ω²), L{cos ωt}=s/(s²+ω²) in their convergence regions.
- **Exponential and time shift** — L{eᵃᵗf(t)}=F(s−a). For delay T≥0, L{u(t−T)f(t−T)}=e⁻ˢᵀF(s).
- **Convolution** — For causal functions, (f*g)(t)=∫₀ᵗ f(τ)g(t−τ)dτ and L{f*g}=FG.
- **Unilateral Z transform** — X(z)=Σₙ₌₀∞ x[n]z⁻ⁿ. For x[n]=aⁿ, X(z)=1/(1−az⁻¹), |z|>|a|.|For x[n]=(1/2)ⁿ, X(z)=z/(z−1/2) for |z
- **Initial and final value** — For the unilateral Laplace transform, f(0⁺)=lim(s→∞)sF(s) when applicable. Final value is lim(s→0)sF(s) when all poles of sF(s) lie strictly in the left half-plane.

## Worked Examples

### Laplace standard pairs

L{t²}=2/s³ for Re(s)>0.

### Exponential and time shift

A unit step delayed by 2 has transform e⁻²ˢ/s.

### Convolution

Convolving 1 with 1 for t≥0 gives t.

### Unilateral Z transform

>1/2.

### Initial and final value

F(s)=1/[s(s+2)] gives final value 1/2.
