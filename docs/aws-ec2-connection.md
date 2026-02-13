# Connect to EC2 via AWS Systems Manager
Use AWS Systems Manager (SSM) Session Manager to proxy SSH connections to EC2 instances that have the SSM Agent and appropriate IAM role. This avoids exposing SSH ports in security groups.

## Prerequisites
- AWS CLI configured & logged in with aws login

## Install session-manager-plugin (macOS)
```bash
brew install --cask session-manager-plugin
```

## SSH client configuration (recommended)
- Add the following to your SSH config file (`~/.ssh/config`) so you can `ssh` using the instance ID as the host. This uses `aws ssm start-session` as a ProxyCommand to forward the SSH connection.
```text
Host i-*
    User ubuntu
    ProxyCommand sh -c "aws ssm start-session --target %h --document-name AWS-StartSSHSession --parameters 'portNumber=%p'"
```

## Generate an SSH key pair (if needed)
```bash
ssh-keygen -t ed25519 -C "your_email@example.com"
```

Provide your public key to the administrator
- Send the contents of `~/.ssh/id_ed25519.pub` to the person who manages the instance. They should add it to the `~/.ssh/authorized_keys` file for the `ubuntu` user (or whichever user you will SSH as).

## Connecting
- Once the public key is installed on the instance and your SSH config is in place, connect using the instance ID as the host:
```bash
ssh i-XXXXXXXXXXXXXXX
```
