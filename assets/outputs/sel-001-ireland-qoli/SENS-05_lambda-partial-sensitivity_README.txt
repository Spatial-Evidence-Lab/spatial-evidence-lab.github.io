SENS-05 Partial QoLI-level lambda sensitivity (13 single-distance indicators)
Release basis: CTRL-01 Final-2026-12-07; DATA-01 (n = 18,914 complete cases)
Method
    1. Take DATA-01 indicator scores Q and the 40 CTRL-01 weights. 
    2. For ENV-01, ENV-03, ENV-04, ENV-05, HEA-02, HEA-03, HEA-04, HEA-05, MOB-02, MOB-03, SOC-01, SOC-04, SOC-05 recover d = ?lambda × ln(Q/100). 
    3. Rescore Q' = 100 × exp(?d / (f × lambda)) for f in {0.5, 0.75, 1, 1.25, 1.5, 2}; hold every other score and weight fixed; rebuild QoLI = sum(p? Q?)/100. 
    4. Report Spearman rho, mean shift, decile movement and top/bottom-decile overlap against the baseline QoLI. 
Checks
    - f = 1 reproduces baseline QoLI (max abs diff 2.8e-14); 
    - median score shifts at f = 0.5 and 1.5 match CTRL-01 Lambda_Sensitivity within 0.012; 
    - indicator effective weights match PAP-01 Figure 1. 
The 13 indicators carry 32.95% of nominal and about 69% of effective weight.
Not covered
SOC-06, MOB-04, SOC-02, SOC-03; settlement-class / county results; network distance.
Files
    - SENS-05_lambda-partial-scenarios.csv (all indicators scaled together) 
    - SENS-05_lambda-partial-one-at-a-time.csv (one indicator at a time, f = 0.5 and 1.5)

