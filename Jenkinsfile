cd ~/SPACE-PROJECT

cat > Jenkinsfile <<'EOF'
pipeline {
    agent any

    options {
        timestamps()
        disableConcurrentBuilds()
    }

    environment {
        DOCKER_REGISTRY = '192.168.73.128:8082'
    }

    stages {

        stage('Git Checkout') {
            steps {
                giti(
                    branch: 'main',
                    url: 'https://github.com/Rawatsandeep001/SPACE-PROJECT.git'
               )
            }
        }

        stage('Maven Build and Test') {
            steps {
                dir('backend') {
                    sh 'mvn -B clean verify'
                }
            }
        }

        stage('SonarQube Analysis') {
            steps {
                script {
                    def scannerHome = tool 'sonar-scanner'

                    withSonarQubeEnv('SonarQube') {
                        sh """
                            "${scannerHome}/bin/sonar-scanner" \
                            -Dsonar.projectKey=space-science \
                            -Dsonar.projectName="Space Science" \
                            -Dsonar.sources=backend/src/main/java \
                            -Dsonar.java.binaries=backend/target/classes \
                            -Dsonar.sourceEncoding=UTF-8
                        """
                    }
                }
            }
        }

        stage('Docker Build') {
            steps {
                sh '''
                    set -eu

                    docker build \
                        -f backend/Dockerfile \
                        -t "$DOCKER_REGISTRY/space-science-backend:$BUILD_NUMBER" \
                        backend

                    docker build \
                        -f Dockerfile \
                        -t "$DOCKER_REGISTRY/space-science-frontend:$BUILD_NUMBER" \
                        .
                '''
            }
        }

        stage('Docker Push to Nexus') {
            steps {
                withCredentials([
                    usernamePassword(
                        credentialsId: 'nexus-docker-creds',
                        usernameVariable: 'NEXUS_USERNAME',
                        passwordVariable: 'NEXUS_PASSWORD'
                    )
                ]) {
                    sh '''
                        set -eu
                        set +x

                        printf '%s' "$NEXUS_PASSWORD" | \
                            docker login "$DOCKER_REGISTRY" \
                            -u "$NEXUS_USERNAME" \
                            --password-stdin

                        docker push \
                            "$DOCKER_REGISTRY/space-science-backend:$BUILD_NUMBER"

                        docker push \
                            "$DOCKER_REGISTRY/space-science-frontend:$BUILD_NUMBER"
                    '''
                }
            }
        }

        stage('Deploy with Docker Compose') {
            steps {
                withCredentials([
                    string(
                        credentialsId: 'space-db-password',
                        variable: 'DB_PASSWORD'
                    )
                ]) {
                    sh '''
                        set -eu
                        umask 077

                        printf '%s\\n' \
                            'POSTGRES_DB=space_science' \
                            'POSTGRES_USER=space_user' \
                            "POSTGRES_PASSWORD=$DB_PASSWORD" > .env

                        export IMAGE_TAG="$BUILD_NUMBER"

                        docker compose \
                            -p space-project \
                            --env-file .env \
                            -f docker-compose.yml \
                            up -d --pull always
                    '''
                }
            }
        }

        stage('Application Health Check') {
            steps {
                sh '''
                    set -eu

                    echo "Checking Space Science application..."

                    for attempt in $(seq 1 30); do
                        if curl -fsS http://localhost/api/contact >/dev/null; then
                            echo "Application health check successful!"
                            exit 0
                        fi

                        echo "Attempt $attempt: Application not ready."
                        sleep 5
                    done

                    echo "Application health check failed."

                    docker compose -p space-project ps

                    docker compose -p space-project \
                        logs --tail=60 backend || true

                    exit 1
                '''
            }
        }
    }

    post {
        always {
            sh 'rm -f .env || true'
        }

        success {
            echo 'Space Science CI/CD pipeline completed successfully!'
        }

        failure {
            echo 'Pipeline failed. Please check the Jenkins console output.'
        }
    }
}
EOF
