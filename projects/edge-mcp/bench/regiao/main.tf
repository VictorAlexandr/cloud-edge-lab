terraform {
  required_providers {
    vercel = {
      source  = "vercel/vercel"
      version = "~> 5.34"
    }
  }
}

variable "time" {
  description = "Slug do time na Vercel que recebe o projeto"
  type        = string
}

# O token vem da variável de ambiente VERCEL_API_TOKEN, nunca de arquivo.
provider "vercel" {
  team = var.time
}

resource "vercel_project" "regiao" {
  name = "edge-mcp-bench"

  resource_config = {
    function_default_regions = ["iad1"] # a us-east-1 da AWS, na Virgínia
  }
}

# Pasta gerada pelo esbuild a partir de bench/checar.ts.
data "vercel_project_directory" "funcao" {
  path = "../../dist"
}

resource "vercel_deployment" "regiao" {
  project_id  = vercel_project.regiao.id
  files       = data.vercel_project_directory.funcao.files
  path_prefix = data.vercel_project_directory.funcao.path
  production  = true
}

output "enderecos" {
  value = vercel_deployment.regiao.domains
}