# Replace the leftover tariff timeout with one operator budget

A first real research task exposed the retained free-tier10min timeout after payments were removed. Reuse the current config/factory/generator boundaries and make the new-task budget explicit, default60min. No new queue, quota, billing or user preference subsystem is required. Current task preservation and network limitations are separate operational concerns.
